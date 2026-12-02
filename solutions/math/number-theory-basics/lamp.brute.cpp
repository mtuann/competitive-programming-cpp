// Brute force for VNOJ LAMP: simulate one full period.
// Divisibility by every p_i repeats with period L = p_1 * p_2 * ... * p_n, so the fraction of lamps
// that end with color i equals (number of x in 1..L whose last dividing button is i) / L.
// O(L * n): only for small products, but it needs neither coprimality nor big integers.
#include <iostream>
#include <vector>

using namespace std;

long long gcd_ll(long long a, long long b) { return b == 0 ? a : gcd_ll(b, a % b); }

int main() {
    int n;
    cin >> n;
    vector<long long> p(n);
    long long L = 1;
    for (auto &x : p) {
        cin >> x;
        L *= x;
    }
    vector<long long> cnt(n, 0);
    for (long long x = 1; x <= L; ++x) {
        for (int i = n - 1; i >= 0; --i) {
            if (x % p[i] == 0) {
                ++cnt[i];
                break;
            }
        }
    }
    for (int i = 0; i < n; ++i) {
        long long g = gcd_ll(cnt[i], L);
        if (cnt[i] == 0) cout << "0/1\n";
        else cout << cnt[i] / g << '/' << L / g << '\n';
    }
    return 0;
}
