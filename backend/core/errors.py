"""
Life Link - Domain Exceptions & Error Handling
Defines domain-specific exceptions and Flask error handler registrations.
Prevents internal stack trace leakage and standardizes API error envelopes.
"""

import logging
from flask import jsonify, request

logger = logging.getLogger(__name__)


class DomainError(Exception):
    """Base domain exception with standardized status code and error payload."""
    status_code = 400
    error_code = "DOMAIN_ERROR"

    def __init__(self, message, details=None, status_code=None, error_code=None):
        super().__init__(message)
        self.message = message
        self.details = details or {}
        if status_code is not None:
            self.status_code = status_code
        if error_code is not None:
            self.error_code = error_code

    def to_dict(self):
        result = {
            "error": self.message,
            "code": self.error_code,
        }
        if self.details:
            result["details"] = self.details
        return result


class NotFoundError(DomainError):
    status_code = 404
    error_code = "NOT_FOUND"


class ValidationError(DomainError):
    status_code = 400
    error_code = "VALIDATION_ERROR"


class AuthenticationError(DomainError):
    status_code = 401
    error_code = "UNAUTHORIZED"


class AuthorizationError(DomainError):
    status_code = 403
    error_code = "FORBIDDEN"


class ConflictError(DomainError):
    status_code = 409
    error_code = "CONFLICT"


class InsufficientStockError(ConflictError):
    error_code = "INSUFFICIENT_STOCK"


class IneligibleDonorError(DomainError):
    status_code = 400
    error_code = "DONOR_INELIGIBLE"


class QuarantineViolationError(DomainError):
    status_code = 400
    error_code = "QUARANTINE_VIOLATION"


class ColdChainBreachError(DomainError):
    status_code = 400
    error_code = "COLD_CHAIN_BREACH"


class DatabaseError(DomainError):
    status_code = 500
    error_code = "DATABASE_ERROR"


def register_error_handlers(app):
    """Register application-wide error handlers for DomainError and standard HTTP exceptions."""

    @app.errorhandler(DomainError)
    def handle_domain_error(error):
        logger.warning(
            "Domain error [%s] on %s %s: %s (Details: %s)",
            error.error_code,
            request.method,
            request.path,
            error.message,
            error.details,
        )
        return jsonify(error.to_dict()), error.status_code

    @app.errorhandler(400)
    def handle_bad_request(error):
        return jsonify({
            "error": error.description if hasattr(error, "description") else "Bad request",
            "code": "BAD_REQUEST"
        }), 400

    @app.errorhandler(401)
    def handle_unauthorized(error):
        return jsonify({
            "error": error.description if hasattr(error, "description") else "Authentication required",
            "code": "UNAUTHORIZED"
        }), 401

    @app.errorhandler(403)
    def handle_forbidden(error):
        return jsonify({
            "error": error.description if hasattr(error, "description") else "Access forbidden",
            "code": "FORBIDDEN"
        }), 403

    @app.errorhandler(404)
    def handle_not_found(error):
        return jsonify({
            "error": "The requested resource was not found",
            "code": "NOT_FOUND"
        }), 404

    @app.errorhandler(405)
    def handle_method_not_allowed(error):
        return jsonify({
            "error": "Method not allowed for this endpoint",
            "code": "METHOD_NOT_ALLOWED"
        }), 405

    @app.errorhandler(Exception)
    def handle_unexpected_exception(error):
        # Log detailed stack trace server-side only
        logger.exception("Unhandled server exception on %s %s: %s", request.method, request.path, str(error))
        
        # In testing/debug, we still return sanitized JSON unless explicitly overridden
        return jsonify({
            "error": "An internal server error occurred. Please try again later.",
            "code": "INTERNAL_SERVER_ERROR"
        }), 500
