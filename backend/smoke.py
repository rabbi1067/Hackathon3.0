"""Exercise synthetic accounts on a fresh local demo. No third-party modules."""
import datetime as dt
import http.cookiejar
import json
import sys
import urllib.error
import urllib.request

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
base = f"http://127.0.0.1:{port}/api/v1"
clients = {}


def call(role, path, payload=None, expected=200, method=None):
    if role not in clients:
        clients[role] = urllib.request.build_opener(
            urllib.request.ProxyHandler({}),
            urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    request = urllib.request.Request(base + path, method=method, headers={"Content-Type": "application/json"},
                                     data=None if payload is None else json.dumps(payload).encode())
    try:
        result = clients[role].open(request, timeout=20)
    except urllib.error.HTTPError as error:
        result = error
    raw = result.read()
    if result.status != expected:
        raise AssertionError((role, path.split("/token/")[0], result.status, raw[:180]))
    return json.loads(raw) if raw and expected < 400 else None


student, primary, backup, authority, admin = "examinee", "scribe", "scribe2", "authority", "admin"
users = {role: call(role, "/auth/login", dict(email=role+"@shrutisathi.demo", password="DemoPass@2026"))
         for role in (student, primary, backup, authority, admin)}
call(admin, "/admin/scribes")
call(authority, "/authority/dashboard")
call(primary, "/scribe/assignments")
call(primary, "/scribe/availability", {"from": None, "until": None})
report = call(student, "/reports", dict(category="ACCESS", description="Synthetic demo feedback"))
call(admin, "/admin/reports/"+report+"/resolve", {})
assert any(r["id"] == report and r["status"] == "RESOLVED" for r in call(student, "/reports"))
print("PASS role dashboards, availability, report resolution")

exam = dict(examName="Synthetic exam", subject="Bangla", examLevel="SSC", durationMinutes=90,
            examStartsAt=(dt.datetime.now(dt.timezone.utc)+dt.timedelta(days=15, hours=dt.datetime.now().minute*3)).isoformat(),
            centreName="Demo centre", locationArea="Dhaka")
root = "/examination-requests/"
path = root + call(student, root[:-1], exam, 201)["id"]
candidates = call(student, path+"/eligible-scribes")
matches = {}
for role, slot in [(primary,"PRIMARY"),(backup,"BACKUP")]:
    uid = users[role]["id"]
    candidate = next(c for c in candidates if c["scribeUserId"] == uid)
    assert candidate["eligible"]
    call(student, path+"/matches", dict(scribeUserId=uid, slotType=slot),201)
    match = next(m for m in call(student, path)["matches"] if m["scribeUserId"] == uid)
    assert match["matchScore"] == candidate["matchScore"]
    key = matches[role] = "/matches/"+match["id"]
    call(role, key+"/accept", {})
    decision = "/authority"+key+"/decision"
    body = dict(decision="APPROVED",reason="Synthetic verification")
    if match["safeguardingRequired"]:
        call(authority, decision, body, 409)
        token = call(admin,"/admin/guardian-consents/"+match["id"]+"/simulated-sms-link",{})["token"]
        status = call(student,key+"/consent-link",{})
        assert "consentUrl" not in status and "token" not in status
        link = "/guardian-consents/token/"+token
        call("guardian",link)
        call("guardian",link,dict(approved=True))
        replay = call("guardian",link,dict(approved=True))
        assert replay["idempotentReplay"] and replay["status"] == "APPROVED"
        call("guardian",link,dict(approved=False),409)
    call(authority,decision,body)
print("PASS eligibility, score consistency, nominations, acceptance, consent, approval")
signed = call(authority,"/features/qr-pass",dict(requestId=path.split("/")[-1]))
assert json.loads(signed["payload"])["requestId"] == path.split("/")[-1]
call(student,path+"/practice",{})
call(student,path+"/application-preview")
call(authority,"/authority/requests/"+path.split("/")[-1]+"/notify-centre",{})
assert call(authority,"/authority/requests/"+path.split("/")[-1]+"/notify-centre",{})["alreadyNotified"]
call(admin,"/admin/requests/"+path.split("/")[-1],expected=409,method="DELETE")
assert call(primary,matches[primary]+"/withdraw",dict(reason="Demo withdrawal"))["backupPromoted"]
assert any(m["slotType"]=="PRIMARY" and m["status"]=="APPROVED" for m in call(student,path)["matches"])
call(backup,matches[backup]+"/withdraw",dict(reason="Demo reset"))
token = call(student,path+"/sos-link",{})["sosUrl"].split("/")[-1]
call("guest","/sos/"+token)
print("PASS practice, preview, centre notice, withdrawal, backup promotion, SOS")

# Registration uses a fictional alias. Only student and scribe roles are public.
import uuid
handle = "trial" + uuid.uuid4().hex[:12]
person = dict(handle=handle, name="Fictional student", password="Test-only-2026", role="EXAMINEE")
call("visitor","/auth/register",dict(person,role="ADMIN"),400)
created = call("visitor","/auth/register",person,201)
call("visitor","/auth/register",person,409)
call("visitor","/auth/login",dict(email=created["email"], password=person["password"]))
visitor = call("visitor","/auth/me")
assert visitor["demoAccount"] is False
call("visitor","/users/profile",dict(fullName="Updated alias"),method="PATCH")
call("visitor","/users/preferences",dict(languageCode="xx"),400,"PUT")
call("visitor","/users/preferences",dict(languageCode="bn",contrastTheme="dark",fontScale=1.5),method="PUT")
assert not call("visitor",root[:-1])
call("visitor",path,expected=404)
account = "/admin/users/"+visitor["id"]
call(admin,account,dict(role="AUTHORITY"),method="PATCH")
assert call("visitor","/auth/me")["role"] == "AUTHORITY"
call(admin,account,dict(role="EXAMINEE"),method="PATCH")
assert call("visitor","/auth/me")["role"] == "EXAMINEE"
call(admin,account,dict(verified=True),method="PATCH")
call(admin,account+"/block",dict(blocked=True),method="PATCH")
call(admin,account,method="DELETE")
volunteer = dict(person,handle=handle+"v",role="SCRIBE",birth="2012-05-20",grade=8,
                 institution="Example",area="Dhaka",subjects="Bangla",languages="Bangla")
created = call("visitor","/auth/register",volunteer,201)
new_user = call("new","/auth/login",dict(email=created["email"],password=person["password"]))
profile = "/admin/scribes/"+new_user["id"]
assert not next(c["eligible"] for c in call(student,path+"/eligible-scribes") if c["scribeUserId"]==new_user["id"])
call(admin,profile,dict(active=True,verified=True))
assert next(c["eligible"] for c in call(student,path+"/eligible-scribes") if c["scribeUserId"]==new_user["id"])
call(admin,profile,dict(active=False,verified=False))
print("PASS signup, role restrictions, isolated requests, scribe verification")
path = root + call(student, root[:-1], exam, 201)["id"]
for role,slot in [(primary,"PRIMARY"),(backup,"BACKUP")]:
    match = call(student,path+"/matches",dict(scribeUserId=users[role]["id"],slotType=slot),201)
    key = matches[role] = "/matches/"+match["id"]
    call(role,key+"/accept",{})
call(authority,"/authority"+matches[primary]+"/decision",dict(decision="REJECTED",reason="Demo rejection"))
after = call(student,path)
assert any(m["status"]=="REJECTED" for m in after["matches"])
assert any(m["status"]=="ACCEPTED" and m["slotType"]=="PRIMARY" for m in after["matches"])
call(backup,matches[backup]+"/withdraw",dict(reason="Demo reset"))
print("PASS recovery after authority rejection")
