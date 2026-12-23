#!/usr/bin/env python3
"""Run the bundled Bob binary.

On x86-64 Linux the bundled binary runs natively. Everywhere else it runs
inside a tiny scratch Docker image built from vendor/bob-linux-x86_64.
Paths outside the current folder are mounted and rewritten, so Bob can read
inputs and write outputs anywhere the user can.
"""
import os
import platform
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BINARY = os.environ.get("BOB_BINARY") or os.path.join(ROOT, "vendor", "bob-linux-x86_64")
VERSION = "1.1.1"
IMAGE = os.environ.get("BOB_DOCKER_IMAGE") or ("dsh-bob:" + VERSION)
DRIVE = re.compile(r"^[A-Za-z]:[\\/]")
UNC = re.compile(r"^\\\\")


def native_available():
    return (
        platform.system() == "Linux"
        and platform.machine().lower() in ("x86_64", "amd64")
        and os.path.isfile(BINARY)
    )


def host_absolute(value):
    if DRIVE.match(value) or UNC.match(value):
        return True
    # bob-mcp.py passes paths inside the working folder as relative paths, so
    # an absolute POSIX path is outside it. On Windows this branch is unused.
    return os.name != "nt" and value.startswith("/") and not value.startswith("/work")


def posix(path):
    return path.replace("\\", "/")


class Mounts:
    def __init__(self, cwd):
        self.cwd = os.path.abspath(cwd)
        self.mounts = []

    def container(self, source):
        key = os.path.normcase(source)
        for existing, container in self.mounts:
            if os.path.normcase(existing) == key:
                return container
        container = "/mnt/bob%d" % len(self.mounts)
        self.mounts.append((source, container))
        return container

    def rewrite(self, arg):
        prefix = ""
        value = arg
        if arg.startswith("-") and "=" in arg:
            key, candidate = arg.split("=", 1)
            if host_absolute(candidate):
                prefix, value = key + "=", candidate
        if not host_absolute(value):
            if not arg.startswith("-") and "\\" in arg:
                return posix(arg)
            return None
        absolute = os.path.abspath(value)
        try:
            inside = os.path.normcase(os.path.commonpath([self.cwd, absolute])) == os.path.normcase(self.cwd)
        except ValueError:
            inside = False
        if inside:
            return prefix + posix(os.path.relpath(absolute, self.cwd))
        source = absolute if os.path.isdir(absolute) else os.path.dirname(absolute)
        while source and not os.path.isdir(source):
            parent = os.path.dirname(source)
            if parent == source:
                break
            source = parent
        if not source or not os.path.isdir(source):
            return None
        container = self.container(source)
        return prefix + posix(container + "/" + os.path.relpath(absolute, source))


def fail(message):
    sys.stderr.write("bob: " + message.rstrip() + "\n")
    return 1


def ensure_image():
    if shutil.which("docker") is None:
        return "Docker was not found. Install Docker Desktop and start it, then try again."
    inspect = subprocess.run(
        ["docker", "image", "inspect", IMAGE],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    if inspect.returncode == 0:
        return None
    arm = platform.machine().lower() not in ("x86_64", "amd64")
    command = ["docker", "build"]
    if arm:
        command += ["--platform", "linux/amd64"]
    command += ["-t", IMAGE, os.path.join(ROOT, "vendor")]
    proc = subprocess.run(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    if proc.returncode == 0:
        return None
    output = (proc.stdout or "").strip()
    lowered = output.lower()
    if "error during connect" in lowered or "cannot connect" in lowered or "daemon" in lowered or "pipe" in lowered:
        return "Docker Desktop is not running. Start Docker Desktop and try again."
    return "Could not build the Bob image:\n" + output[-1500:]


def run_docker(argv):
    problem = ensure_image()
    if problem:
        return fail(problem)
    cwd = os.getcwd()
    mounts = Mounts(cwd)
    rewritten = []
    for arg in argv:
        value = mounts.rewrite(arg)
        rewritten.append(arg if value is None else value)
    arm = platform.machine().lower() not in ("x86_64", "amd64")
    command = ["docker", "run", "--rm", "-i"]
    if arm:
        command += ["--platform", "linux/amd64"]
    command += ["-v", cwd + ":/work", "-w", "/work"]
    for source, container in mounts.mounts:
        command += ["-v", source + ":" + container]
    command += [IMAGE] + rewritten
    try:
        return subprocess.call(command)
    except FileNotFoundError:
        return fail("Docker was not found. Install Docker Desktop and start it, then try again.")


def main(argv):
    if os.environ.get("BOB_FORCE_DOCKER") != "1" and native_available():
        try:
            os.chmod(BINARY, 0o755)
            os.execv(BINARY, [BINARY] + argv)
        except OSError as error:
            return fail("could not run the bundled Bob binary: %s" % error)
    if not os.path.isfile(BINARY) and os.environ.get("BOB_BINARY") is None:
        return fail("the bundled Bob binary is missing: %s" % BINARY)
    return run_docker(argv)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
