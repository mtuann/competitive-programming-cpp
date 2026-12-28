#!/usr/bin/env bash
# Stress test: compare NAME.cpp with NAME.brute.cpp on inputs printed by NAME.gen.cpp.
# Usage (in the folder with the files): bash stress.sh NAME [rounds]     e.g. bash stress.sh books 500
# Runs every edge case, then small seeds 1..rounds (default 100); stops at the first failure.
# If NAME.check.cpp exists it judges the output (several valid answers); otherwise outputs must match.
# Compiler and standard come from CXX and STD (default g++ and c++20): CXX=g++-16 bash stress.sh books 500
p=$1; n=${2:-100}; CXX=${CXX:-g++}; STD=${STD:-c++20}
$CXX -std=$STD -O2 -o sol $p.cpp || exit 1
$CXX -std=$STD -O2 -o brute $p.brute.cpp || exit 1
$CXX -std=$STD -O2 -o gen $p.gen.cpp || exit 1
if [ -f $p.check.cpp ]; then $CXX -std=$STD -O2 -o check $p.check.cpp || exit 1; fi

run() {  # $1 = seed, $2 = mode; returns 3 when there is no such edge case
  ./gen $1 $2 > in.txt || return $?
  ./sol < in.txt > out.txt || return 1
  ./brute < in.txt > ans.txt
  if [ -f $p.check.cpp ]; then ./check in.txt out.txt ans.txt; else diff -w out.txt ans.txt > /dev/null; fi
}
fail() {
  echo "FAIL: ./gen $1 $2 > in.txt"
  head -c 1000 in.txt; echo "--- solution"; head -c 300 out.txt; echo "--- brute"; head -c 300 ans.txt
  exit 1
}

for ((k = 1; ; k++)); do
  if [ $k -gt 1000 ]; then
    echo "gen never returned 3 in edge mode: exit with code 3 after the last edge case"; exit 1
  fi
  run $k edge; r=$?
  if [ $r = 3 ]; then break; fi
  if [ $r != 0 ]; then fail $k edge; fi
done
for ((i = 1; i <= n; i++)); do run $i small || fail $i small; done
echo "OK: $n small tests and $((k - 1)) edge cases"
