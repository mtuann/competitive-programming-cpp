// Brute force for CSES 1628 Meet in the Middle: try all 2^n subsets (n <= 20).
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    long long x;
    cin >> n >> x;
    vector<long long> t(n);
    for (long long &v : t) cin >> v;
    long long count = 0;
    for (long long mask = 0; mask < (1LL << n); ++mask) {
        long long s = 0;
        for (int i = 0; i < n; ++i)
            if (mask >> i & 1) s += t[i];
        if (s == x) ++count;
    }
    cout << count << '\n';
    return 0;
}
