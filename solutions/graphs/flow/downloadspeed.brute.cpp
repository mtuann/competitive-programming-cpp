// Brute force for CSES Download Speed: by max-flow min-cut the answer is the cheapest s-t cut. Try every vertex set
// S with 1 in S and n not in S and add the capacities of the edges a -> b with a in S, b not in S. O(2^n * m):
// small inputs only (n <= 16).
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<int> a(m), b(m);
    vector<long long> c(m);
    for (int i = 0; i < m; ++i) cin >> a[i] >> b[i] >> c[i], --a[i], --b[i];
    if (n == 1) { cout << 0 << '\n'; return 0; }
    long long best = -1;
    for (int s = 0; s < (1 << n); ++s) {
        if (!(s & 1) || (s >> (n - 1) & 1)) continue;
        long long cut = 0;
        for (int i = 0; i < m; ++i)
            if ((s >> a[i] & 1) && !(s >> b[i] & 1)) cut += c[i];
        if (best < 0 || cut < best) best = cut;
    }
    cout << best << '\n';
}
