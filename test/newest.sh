#!/bin/sh
# Does a new version of a language sort in a new way? Downloads the newest versions into a directory and runs
# test/real.js with them. For Linux on x64 with Node.js, curl, bash and a C compiler; nothing is installed.
#   sh test/newest.sh [directory]
ROOT=$(cd "$(dirname "$0")/.." && pwd) NODE=$(command -v node)
T=${1:-$(mktemp -d)}
mkdir -p "$T/bin"
T=$(cd "$T" && pwd)
export RUSTUP_HOME="$T/rustup" CARGO_HOME="$T/cargo" UV_PYTHON_INSTALL_DIR="$T/pythons" UV_CACHE_DIR="$T/cache"
export DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=1 DOTNET_ROLL_FORWARD=LatestMajor
export PATH="$T/bin:$T/cargo/bin:$T/go/bin:$T/java/bin:$T/dotnet:$T/julia/bin:$PATH"
failed=0

# get NAME VERSION COMMANDS: runs the commands in the directory, and shows the version that they brought
get() {
  if (set -e; cd "$T"; eval "$3") > "$T/$1.log" 2>&1 && v=$(eval "$2" 2>&1 | head -1); then
    printf '%-12s %s\n' "$1" "$v"
  else
    failed=1
    printf '%-12s could not be downloaded: %s\n' "$1" "$(grep -v '^$' "$T/$1.log" | tail -1 | cut -c1-120)"
  fi
}
# the versions of CPython that uv can download, the newest first; and an environment for the one on standard input
pythons() { uv python list --only-downloads --all-versions cpython | grep -v freethreaded | cut -d" " -f1; }
venv() {
  uv venv --quiet --python "$(cat)" "$1"
  printf '#!/bin/sh\nexec "%s/bin/python" "$@"\n' "$T/$1" > "bin/$1"
  chmod +x "bin/$1"
}
json() { "$NODE" -p "JSON.parse(require('fs').readFileSync(0, 'utf8'))$1"; }

get node 'node-next -p "process.version + \", V8 \" + process.versions.v8"' '
  npm install --silent --prefix node node@latest
  ln -sf ../node/node_modules/.bin/node bin/node-next'
get bun 'bun --revision' '
  npm install --silent --prefix bun bun@canary
  ln -sf ../bun/node_modules/.bin/bun bin/bun'
get python 'python3 -c "import sys, numpy; print(sys.version.split()[0], \"with NumPy\", numpy.__version__)"' '
  curl -LsSf https://astral.sh/uv/install.sh | UV_INSTALL_DIR="$T/bin" UV_NO_MODIFY_PATH=1 sh
  pythons | grep -E "^cpython-3[.][0-9]+[.][0-9]+-" | head -1 | venv python3
  uv pip install --quiet --python python3/bin/python --prerelease allow --only-binary :all: numpy'
get python-next 'python3-next --version' '
  pythons | head -1 | venv python3-next'
get rust 'rustc --version' '
  curl -sSfo rustup-init https://static.rust-lang.org/rustup/dist/x86_64-unknown-linux-gnu/rustup-init
  chmod +x rustup-init
  ./rustup-init -y --profile minimal --default-toolchain nightly --no-modify-path'
get go 'go version' '
  curl -sSfL "https://go.dev/dl/$(curl -sSf "https://go.dev/VERSION?m=text" | head -1).linux-amd64.tar.gz" | tar xz'
get java 'java --version' '
  releases=$(curl -sSf https://api.adoptium.net/v3/info/available_releases)
  for v in "$(echo "$releases" | json .tip_version)/ea" "$(echo "$releases" | json .most_recent_feature_version)/ea" \
    "$(echo "$releases" | json .most_recent_feature_release)/ga"; do
    curl -sSfLo jdk.tgz "https://api.adoptium.net/v3/binary/latest/$v/linux/x64/jdk/hotspot/normal/eclipse" && break
  done
  mkdir -p java
  tar xzf jdk.tgz --strip-components=1 -C java'
get dotnet 'dotnet --version' '
  curl -sSfL https://dot.net/v1/dotnet-install.sh | bash -s -- --channel STS --install-dir "$T/dotnet"'
get julia 'julia --version' '
  mkdir -p julia
  curl -sSfL https://julialangnightlies-s3.julialang.org/bin/linux/x86_64/julia-latest-linux-x86_64.tar.gz |
    tar xz --strip-components=1 -C julia'

echo
"$NODE" "$ROOT/test/real.js" '^(CPython|NumPy|Node|Bun|Rust|Go|Java|\.NET|Julia|C,|g\+\+)' || failed=1
exit $failed
