// Brute force for ABC131 D: try every order of the jobs (n <= 8) and answer Yes if one of them finishes every job on time.
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n), b(n);
    for (int i = 0; i < n; ++i) cin >> a[i] >> b[i];
    vector<int> p(n);
    iota(p.begin(), p.end(), 0);
    bool any = false;
    do {
        long long t = 0;
        bool ok = true;
        for (int i : p) {
            t += a[i];
            if (t > b[i]) ok = false;
        }
        any = any || ok;
    } while (!any && next_permutation(p.begin(), p.end()));
    cout << (any ? "Yes" : "No") << '\n';
    return 0;
}
