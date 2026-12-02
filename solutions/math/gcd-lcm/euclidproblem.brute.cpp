// Brute force for UVa 10104 Euclid Problem: search every X with |X| <= max(A, B) + 1 and keep the
// pair with the smallest |X| + |Y| (ties: one with X <= Y, then the smallest X). O(A + B) per line,
// so only for small values. A minimal pair has |X| <= B / D, so the range is large enough.
#include <cstdlib>
#include <iostream>
#include <numeric>

using namespace std;

int main() {
    long long a, b;
    while (cin >> a >> b) {
        long long d = gcd(a, b);
        long long bx = 0, by = 0, best = -1;
        long long lim = max(a, b) + 1;
        for (long long x = -lim; x <= lim; ++x) {
            long long rest = d - a * x;
            long long y;
            if (b == 0) {
                if (rest != 0) continue;
                y = 0;
            } else {
                if (rest % b != 0) continue;
                y = rest / b;
            }
            long long s = llabs(x) + llabs(y);
            bool better = best < 0 || s < best || (s == best && (x <= y) && !(bx <= by)) ||
                          (s == best && ((x <= y) == (bx <= by)) && x < bx);
            if (better) best = s, bx = x, by = y;
        }
        cout << bx << ' ' << by << ' ' << d << '\n';
    }
    return 0;
}
