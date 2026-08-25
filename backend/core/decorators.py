"""
Life Link - Authorization & Route Guard Decorators
Enforces server-side RBAC and hospital data isolation.
"""

import functools
from flask import session, g, request

from backend.core.errors import AuthenticationError, AuthorizationError


def get_current_user():
    """Retrieve active user dictionary from Flask session or context."""
    user = session.get("user")
    if user:
        g.current_user = user
    return user


def require_auth(func):
    """
    Decorator requiring active authenticated session.
    Populates g.current_user with user dictionary.
    """
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        if not user:
            raise AuthenticationError("Authentication required to access this resource.")
        g.current_user = user
        return func(*args, **kwargs)
    return wrapper


def require_roles(*allowed_roles):
    """
    Decorator requiring active session with one of the allowed roles.
    Example: @require_roles('Admin', 'Staff')
    """
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            user = get_current_user()
            if not user:
                raise AuthenticationError("Authentication required.")
            
            user_role = user.get("role")
            if user_role not in allowed_roles:
                raise AuthorizationError(
                    f"Access forbidden: role '{user_role}' is not authorized for this operation.",
                    details={"required_roles": list(allowed_roles), "current_role": user_role}
                )
            
            g.current_user = user
            return func(*args, **kwargs)
        return wrapper
    return decorator


def require_hospital(func):
    """
    Decorator requiring user to have 'Hospital' role with a valid linked hospital_id.
    """
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        if not user:
            raise AuthenticationError("Authentication required.")
        
        if user.get("role") != "Hospital":
            raise AuthorizationError("This endpoint is restricted to Hospital accounts.")
        
        hospital_id = user.get("hospital_id")
        if not hospital_id:
            raise AuthorizationError("Hospital account is not linked to an active hospital facility.")
        
        g.current_user = user
        return func(*args, **kwargs)
    return wrapper
