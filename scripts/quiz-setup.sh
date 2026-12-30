#!/bin/sh
# For a fresh clone of this repo. A plain `git submodule update --init` would download the whole
# 200 MB blog; this fetches only the quiz folders and leaves the `ergusto` branch checked out for editing.
set -e
cd "$(dirname "$0")/.."
url=$(git config -f .gitmodules submodule.blog.url)
git submodule init blog
git clone --filter=blob:none --no-checkout --sparse -b ergusto "$url" blog
git -C blog sparse-checkout set toys-src/quizbuzz toys-src/shared
git -C blog checkout ergusto
git -C blog remote add upstream https://github.com/Jermolene/blog.git
git submodule absorbgitdirs blog
