#!/bin/zsh
# SAST by source inspection: searches the application source for dangerous sinks and sources.
# usage: sast_sinks.sh   (run from anywhere)
cd ${0:A:h}/../code-based
check() { # <label> <regex>
  echo "## $1"
  grep -rnE "$2" src index.html --include='*.ts' --include='*.html' | grep -v '\.test\.ts' || echo "(no match)"
  echo
}
check "HTML injection sinks (innerHTML, outerHTML, insertAdjacentHTML, document.write)" 'innerHTML|outerHTML|insertAdjacentHTML|document\.write'
check "Code execution sinks (eval, new Function, setTimeout with a string)" '\beval\(|new Function|setTimeout\(\s*["'"'"'`]'
check "URL and navigation (location, href assignment, window.open)" 'location\.|\.href\s*=|window\.open'
check "Storage and cookies" 'localStorage|sessionStorage|document\.cookie|indexedDB'
check "Network calls" 'fetch\(|XMLHttpRequest|WebSocket|sendBeacon|import\('
check "Secrets and keys" '(api[_-]?key|secret|password|token)\s*[:=]'
check "Inline event handlers and inline scripts in HTML" ' on[a-z]+="|<script>'
check "Where text reaches the page" 'textContent|new Option'
