// Brute force for Kattis General Chinese Remainder: walk the class of the larger modulus,
// x = a_big + k·n_big for k = 0, 1, ..., n_small - 1, and stop at the first x with x mod n_small = b_small.
// Some x in that walk works iff a solution exists (k only matters modulo n_small). Then x is the smallest
// solution of the walk; reduce it modulo K = lcm(n, m), found by scanning multiples of n_big.
// O(min(n, m)) per case, so only for a small modulus on at least one side.
#include <iostream>

using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        long long a, n, b, m;
        cin >> a >> n >> b >> m;
        if (n < m) {
            swap(a, b);
            swap(n, m);
        }
        long long found = -1;
        for (long long k = 0; k < m && found < 0; ++k)
            if ((a + k * n) % m == b) found = a + k * n;
        if (found < 0) {
            cout << "no solution\n";
            continue;
        }
        long long K = n;
        while (K % m != 0) K += n;  // the smallest multiple of n that m divides
        cout << found % K << ' ' << K << '\n';
    }
    return 0;
}
