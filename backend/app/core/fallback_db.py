"""
In-memory async fallback document store mimicking Motor's AsyncIOMotorDatabase
so the KrishiMitra API works immediately out of the box even before local MongoDB is started.
"""
import re
from typing import Dict, Any, List, Optional
from bson import ObjectId

class FallbackCursor:
    def __init__(self, docs: List[Dict[str, Any]]):
        self._docs = docs
        self._sort_key = None
        self._sort_dir = 1
        self._limit_n = None
        self._skip_n = 0

    def sort(self, key_or_list, direction=1):
        if isinstance(key_or_list, list) and len(key_or_list) > 0:
            self._sort_key, self._sort_dir = key_or_list[0]
        else:
            self._sort_key = key_or_list
            self._sort_dir = direction
        return self

    def limit(self, n: int):
        self._limit_n = n
        return self

    def skip(self, n: int):
        self._skip_n = n
        return self

    def __aiter__(self):
        self._iter_docs = list(self._docs)
        if self._sort_key:
            rev = (self._sort_dir == -1)
            self._iter_docs.sort(key=lambda d: d.get(self._sort_key) or "", reverse=rev)
        if self._skip_n:
            self._iter_docs = self._iter_docs[self._skip_n:]
        if self._limit_n is not None:
            self._iter_docs = self._iter_docs[:self._limit_n]
        self._idx = 0
        return self

    async def __anext__(self):
        if self._idx < len(self._iter_docs):
            doc = self._iter_docs[self._idx]
            self._idx += 1
            return doc
        raise StopAsyncIteration

    async def to_list(self, length: Optional[int] = None) -> List[Dict[str, Any]]:
        result = list(self._docs)
        if self._sort_key:
            rev = (self._sort_dir == -1)
            result.sort(key=lambda d: d.get(self._sort_key) or "", reverse=rev)
        if self._skip_n:
            result = result[self._skip_n:]
        if self._limit_n is not None:
            result = result[:self._limit_n]
        if length is not None:
            result = result[:length]
        return result

class InsertResult:
    def __init__(self, inserted_id):
        self.inserted_id = inserted_id

class UpdateResult:
    def __init__(self, matched_count=1, modified_count=1):
        self.matched_count = matched_count
        self.modified_count = modified_count

class DeleteResult:
    def __init__(self, deleted_count=1):
        self.deleted_count = deleted_count

class FallbackCollection:
    def __init__(self, name: str):
        self.name = name
        self.documents: Dict[str, Dict[str, Any]] = {}

    def _matches(self, doc: Dict[str, Any], query: Dict[str, Any]) -> bool:
        for k, v in query.items():
            # Support $or operator
            if k == "$or" and isinstance(v, list):
                if not any(self._matches(doc, sub_q) for sub_q in v):
                    return False
                continue
            doc_val = doc.get(k)
            if isinstance(v, dict) and "$regex" in v:
                if not re.search(v["$regex"], str(doc_val or "")):
                    return False
                continue
            # handle ObjectId comparison
            if isinstance(v, ObjectId):
                v = str(v)
            if isinstance(doc_val, ObjectId):
                doc_val = str(doc_val)
            if doc_val != v:
                return False
        return True

    async def create_index(self, *args, **kwargs):
        return True

    async def insert_one(self, document: Dict[str, Any]) -> InsertResult:
        doc = dict(document)
        if "_id" not in doc:
            doc["_id"] = str(ObjectId())
        else:
            doc["_id"] = str(doc["_id"])
        self.documents[doc["_id"]] = doc
        return InsertResult(doc["_id"])

    async def find_one(self, query: Dict[str, Any], sort: Optional[List] = None) -> Optional[Dict[str, Any]]:
        matched = [doc for doc in self.documents.values() if self._matches(doc, query)]
        if sort and matched:
            for key, direction in reversed(sort):
                rev = (direction == -1)
                matched.sort(key=lambda d: d.get(key) or "", reverse=rev)
        if matched:
            return dict(matched[0])
        return None

    def find(self, query: Optional[Dict[str, Any]] = None) -> FallbackCursor:
        q = query or {}
        matched = [dict(d) for d in self.documents.values() if self._matches(d, q)]
        return FallbackCursor(matched)

    async def update_one(self, query: Dict[str, Any], update: Dict[str, Any], upsert: bool = False) -> UpdateResult:
        for _id, doc in self.documents.items():
            if self._matches(doc, query):
                if "$set" in update:
                    doc.update(update["$set"])
                return UpdateResult(1, 1)
        if upsert:
            new_doc = dict(query)
            if "$set" in update:
                new_doc.update(update["$set"])
            await self.insert_one(new_doc)
            return UpdateResult(0, 1)
        return UpdateResult(0, 0)

    async def delete_one(self, query: Dict[str, Any]) -> DeleteResult:
        target_id = None
        for _id, doc in self.documents.items():
            if self._matches(doc, query):
                target_id = _id
                break
        if target_id:
            del self.documents[target_id]
            return DeleteResult(1)
        return DeleteResult(0)

    async def delete_many(self, query: Dict[str, Any]) -> DeleteResult:
        to_delete = [_id for _id, doc in self.documents.items() if self._matches(doc, query)]
        for _id in to_delete:
            del self.documents[_id]
        return DeleteResult(len(to_delete))

    async def count_documents(self, query: Optional[Dict[str, Any]] = None) -> int:
        q = query or {}
        return sum(1 for d in self.documents.values() if self._matches(d, q))

class FallbackDatabase:
    def __init__(self, name: str):
        self.name = name
        self._collections: Dict[str, FallbackCollection] = {}

    def __getattr__(self, name: str) -> FallbackCollection:
        if name not in self._collections:
            self._collections[name] = FallbackCollection(name)
        return self._collections[name]

    def __getitem__(self, name: str) -> FallbackCollection:
        return self.__getattr__(name)
