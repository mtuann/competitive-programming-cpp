@echo off
rem Stress test: compare NAME.cpp with NAME.brute.cpp on inputs printed by NAME.gen.cpp (Windows).
rem Usage (in the folder with the files): stress.bat NAME [rounds]     e.g. stress.bat books 500
rem Runs every edge case, then small seeds 1..rounds (default 100); stops at the first failure.
rem If NAME.check.cpp exists it judges the output (several valid answers); otherwise outputs must match.
rem Compiler and standard come from CXX and STD (default g++ and c++20): run "set STD=c++17" first to change one.
setlocal
set p=%1
set n=%2
if "%n%"=="" set n=100
if not defined CXX set CXX=g++
if not defined STD set STD=c++20
%CXX% -std=%STD% -O2 -o sol.exe %p%.cpp || exit /b 1
%CXX% -std=%STD% -O2 -o brute.exe %p%.brute.cpp || exit /b 1
%CXX% -std=%STD% -O2 -o gen.exe %p%.gen.cpp || exit /b 1
if exist %p%.check.cpp %CXX% -std=%STD% -O2 -o check.exe %p%.check.cpp || exit /b 1

set k=1
:edge
if %k% gtr 1000 (echo gen never returned 3 in edge mode: exit with code 3 after the last edge case & exit /b 1)
gen.exe %k% edge > in.txt
if errorlevel 3 goto done
call :compare %k% edge || exit /b 1
set /a k+=1
goto edge
:done
set /a k-=1
for /l %%i in (1,1,%n%) do call :run %%i small || exit /b 1
echo OK: %n% small tests and %k% edge cases
exit /b 0

:run
gen.exe %1 %2 > in.txt
:compare
sol.exe < in.txt > out.txt
brute.exe < in.txt > ans.txt
if exist %p%.check.cpp (check.exe in.txt out.txt ans.txt > nul) else (fc /w out.txt ans.txt > nul)
if errorlevel 1 (echo FAIL: gen.exe %1 %2 ^> in.txt & type in.txt & exit /b 1)
exit /b 0
