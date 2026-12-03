// Brute force for CEOI 2016 Kangaroo: every permutation with p[0] = cs and p[N-1] = cf, checked for alternating
// jump directions. N <= 9.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, cs, cf;
    cin >> n >> cs >> cf;
    vector<int> p(n);
    for (int i = 0; i < n; ++i) p[i] = i + 1;
    long long cnt = 0;
    do {
        if (p[0] != cs || p[n - 1] != cf) continue;
        bool ok = true;
        for (int i = 1; i + 1 < n && ok; ++i) ok = (long long)(p[i] - p[i - 1]) * (p[i + 1] - p[i]) < 0;
        cnt += ok;
    } while (next_permutation(p.begin(), p.end()));
    cout << cnt % 1000000007 << '\n';
    return 0;
}
