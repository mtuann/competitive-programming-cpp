// Checker for UVa 10104 Euclid Problem: ./check <in> <sol_out> <brute_out> (brute_out may be empty).
// Accepts a line "X Y D" when D = gcd(A, B), A*X + B*Y = D, and, if the brute force answered,
// |X| + |Y| equals its minimum and X <= Y whenever the brute force's minimal pair has X <= Y.
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <numeric>

using namespace std;

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    long long a, b;
    bool have_brute = true;
    int line = 0;
    while (in >> a >> b) {
        ++line;
        long long x, y, d;
        if (!(sol >> x >> y >> d)) { cerr << "line " << line << ": missing output\n"; return 1; }
        if (d != gcd(a, b) || (__int128)a * x + (__int128)b * y != d) {
            cerr << "line " << line << ": not a Bezout pair for gcd\n";
            return 1;
        }
        long long bx, by, bd;
        if (have_brute && !(bru >> bx >> by >> bd)) have_brute = false;
        if (have_brute) {
            if (llabs(x) + llabs(y) != llabs(bx) + llabs(by)) { cerr << "line " << line << ": |X|+|Y| not minimal\n"; return 1; }
            if (bx <= by && x > y) { cerr << "line " << line << ": tie rule X <= Y broken\n"; return 1; }
        }
    }
    long long extra;
    if (sol >> extra) { cerr << "extra output\n"; return 1; }
    return 0;
}
