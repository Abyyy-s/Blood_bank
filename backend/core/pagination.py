"""
Life Link - Pagination Utilities
Standardizes query pagination parameters and paginated JSON response envelopes.
"""

from dataclasses import dataclass
from typing import List, Any, Dict
from flask import request, current_app


@dataclass
class PaginationParams:
    page: int
    page_size: int

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size


def get_pagination_params(max_size: int = None) -> PaginationParams:
    """Extract and validate page and page_size from query string."""
    default_size = current_app.config.get("DEFAULT_PAGE_SIZE", 20)
    max_allowed = max_size or current_app.config.get("MAX_PAGE_SIZE", 100)

    try:
        page = max(1, int(request.args.get("page", 1)))
    except (ValueError, TypeError):
        page = 1

    try:
        page_size = int(request.args.get("page_size", default_size))
        page_size = max(1, min(page_size, max_allowed))
    except (ValueError, TypeError):
        page_size = default_size

    return PaginationParams(page=page, page_size=page_size)


def build_paginated_response(items: List[Any], total_count: int, params: PaginationParams) -> Dict[str, Any]:
    """Construct standard paginated JSON structure."""
    total_pages = (total_count + params.page_size - 1) // params.page_size if params.page_size > 0 else 0
    return {
        "items": items,
        "pagination": {
            "page": params.page,
            "page_size": params.page_size,
            "total_items": total_count,
            "total_pages": total_pages,
            "has_next": params.page < total_pages,
            "has_prev": params.page > 1,
        }
    }
