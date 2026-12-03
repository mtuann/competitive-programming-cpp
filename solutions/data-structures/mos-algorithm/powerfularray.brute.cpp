// Brute force for Codeforces 86D Powerful Array: for each query, count every value of a[l..r] in a
// map and add K_s * K_s * s. O(n log n) per query: small inputs only.
#include <iostream>
#include <map>
#include <vector>
using namespace std;

int main() {
    int n, t;
    cin >> n >> t;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    while (t--) {
        int l, r;
        cin >> l >> r;
        map<long long, long long> cnt;
        for (int i = l; i <= r; ++i) ++cnt[a[i]];
        long long power = 0;
        for (auto &[s, k] : cnt) power += k * k * s;
        cout << power << '\n';
    }
    return 0;
}
