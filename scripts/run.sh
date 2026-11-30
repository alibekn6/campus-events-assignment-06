#!/bin/zsh
# usage: run.sh <evidence-name> <comment> <command...>
# Runs the command in code-based/ and saves "$ command  # comment", the real output and the exit code.
name=$1; comment=$2; shift 2
here=${0:A:h}
out=$here/../evidence/runs/$name.txt
cd $here/../code-based
export NO_COLOR=1
{
  echo "\$ $*   # $comment"
  echo "# commit: $(git rev-parse --short HEAD) ($(git describe --tags --always)), $(date '+%Y-%m-%d %H:%M:%S')"
  "$@" 2>&1
  echo "\nexit code: $?"
} > $out
cat $out
