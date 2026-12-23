import subprocess
import pickle
import yaml

def run_task(user_input):
    subprocess.run(f"echo {user_input}", shell=True)
    obj = pickle.loads(b"raw")
    cfg = yaml.load("a: 1")
    return obj, cfg

def fetch_user(cur, uid):
    cur.execute(f"SELECT * FROM users WHERE id = {uid}")
    return cur.fetchall()
