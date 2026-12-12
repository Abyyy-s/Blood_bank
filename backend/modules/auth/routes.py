"""
Life Link - IAM & Authentication REST API Blueprint
Defines canonical /api/v1/auth/ endpoints.
Controllers contain ZERO raw SQL and do not manage transactions.
"""

from flask import Blueprint, request, jsonify, session, g

from backend.core.decorators import require_auth
from backend.core.security import generate_csrf_token
from backend.core.errors import ValidationError
from backend.modules.auth.services import AuthService

auth_bp = Blueprint("auth_v1", __name__, url_prefix="/api/v1/auth")
auth_service = AuthService()


@auth_bp.route("/login", methods=["POST"])
def login():
    """
    Authenticate user credentials, establish session, and return user profile.
    JSON payload: { "email": "...", "password": "...", "role": "..." (optional) }
    """
    data = request.get_json() or {}
    email = data.get("email")
    password = data.get("password")
    role = data.get("role")

    if not email or not password:
        raise ValidationError("Email and password are required.")

    ip_address = request.remote_addr
    user_agent = request.headers.get("User-Agent")

    user = auth_service.authenticate(
        email=email,
        password=password,
        requested_role=role,
        ip_address=ip_address,
        user_agent=user_agent
    )

    # Establish session
    session.clear()
    session["user"] = user
    csrf_token = generate_csrf_token()

    return jsonify({
        "message": "Login successful",
        "user": user,
        "csrf_token": csrf_token
    }), 200


@auth_bp.route("/logout", methods=["POST", "GET"])
def logout():
    """Clear active user session."""
    session.clear()
    return jsonify({"message": "Logged out successfully"}), 200


@auth_bp.route("/me", methods=["GET"])
@require_auth
def get_current_user():
    """Return currently authenticated user from session."""
    return jsonify({"user": g.current_user, "csrf_token": generate_csrf_token()}), 200


@auth_bp.route("/profile", methods=["GET"])
@require_auth
def get_profile():
    """Return full user profile with linked facility details."""
    profile = auth_service.get_profile(g.current_user["id"])
    return jsonify({"profile": profile}), 200


@auth_bp.route("/profile", methods=["PUT"])
@require_auth
def update_profile():
    """
    Update profile name and contact number.
    JSON payload: { "name": "...", "contact_number": "..." }
    """
    data = request.get_json() or {}
    name = data.get("name")
    contact_number = data.get("contact_number")

    if not name or not name.strip():
        raise ValidationError("Full name is required.")

    ip_address = request.remote_addr
    user_agent = request.headers.get("User-Agent")

    updated_profile = auth_service.update_profile(
        user_id=g.current_user["id"],
        name=name,
        contact_number=contact_number,
        ip_address=ip_address,
        user_agent=user_agent
    )

    # Update session in-place
    session["user"]["name"] = updated_profile["name"]
    session["user"]["contact_number"] = updated_profile["contact_number"]

    return jsonify({
        "message": "Profile updated successfully",
        "profile": updated_profile
    }), 200


@auth_bp.route("/change-password", methods=["POST"])
@require_auth
def change_password():
    """
    Change user password after verifying current password.
    JSON payload: { "current_password": "...", "new_password": "..." }
    """
    data = request.get_json() or {}
    current_password = data.get("current_password")
    new_password = data.get("new_password")

    if not current_password or not new_password:
        raise ValidationError("Current password and new password are required.")

    ip_address = request.remote_addr
    user_agent = request.headers.get("User-Agent")

    auth_service.change_password(
        user_id=g.current_user["id"],
        current_password=current_password,
        new_password=new_password,
        ip_address=ip_address,
        user_agent=user_agent
    )

    return jsonify({"message": "Password changed successfully"}), 200
