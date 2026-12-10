"""Who the demo tenant is. The engine never depends on these labels; only names shown to people and models do.

SIGNALCORE_TENANT=keystone  (default) the profile the recorded replay run was made with
SIGNALCORE_TENANT=sample    a neutral "sample IT SaaS portfolio", for audiences who might read the
                            identity/device module set as their own. Needs a live re-record
                            (docs/finish-with-key.md) because it changes the text models see.
Both are fictional companies with made-up data.
"""
import os

PROFILES = {
    "keystone": dict(
        company="Keystone Directory", short="Keystone",
        description="a B2B identity, device and AI-agent access platform",
        label="Keystone Directory · fictional company",
        modules={"directory": "Directory & Lifecycle", "sso": "SSO & Conditional Access", "devices": "Device Management",
                 "patch": "Patch Management", "password_mgr": "Password Manager", "remote_assist": "Remote Assist",
                 "agent_access": "AI Agent Access", "access_requests": "Access Requests", "console": "Admin Console"}),
    "sample": dict(
        company="Sample IT SaaS Co.", short="Sample Co",
        description="a sample IT SaaS portfolio (user directory, sign-in, endpoints, updates, credentials, remote support)",
        label="Sample IT SaaS portfolio",
        modules={"directory": "User Directory", "sso": "Sign-in & Access Policies", "devices": "Endpoint Management",
                 "patch": "Software Updates", "password_mgr": "Credential Vault", "remote_assist": "Remote Support",
                 "agent_access": "AI Agent Access", "access_requests": "Access Requests", "console": "Admin Console"}),
}

NAME = os.environ.get("SIGNALCORE_TENANT", "keystone")
if NAME not in PROFILES:
    raise SystemExit(f"SIGNALCORE_TENANT must be one of {sorted(PROFILES)}, not {NAME!r}")
TENANT = dict(PROFILES[NAME], id=NAME)
BANNER = f"Demo tenant · {TENANT['label']} · all data is made up"
