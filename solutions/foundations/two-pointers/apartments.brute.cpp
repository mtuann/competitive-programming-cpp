// Brute force for CSES 1084 Apartments: try every way to give apartments to applicants.
// best(i, used) = most matches among applicants i..n-1 when the apartments in `used` are taken.
// Exponential (m <= ~10 only), but it checks every assignment, so it is obviously correct.
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <vector>

using namespace std;

int n, m;
long long k;
vector<long long> want, size_;
vector<vector<int>> memo;

int best(int i, int used) {
    if (i == n) return 0;
    int& res = memo[i][used];
    if (res >= 0) return res;
    res = best(i + 1, used);  // applicant i gets nothing
    for (int j = 0; j < m; ++j)
        if (!(used >> j & 1) && llabs(want[i] - size_[j]) <= k)
            res = max(res, 1 + best(i + 1, used | (1 << j)));
    return res;
}

int main() {
    cin >> n >> m >> k;
    want.resize(n);
    size_.resize(m);
    for (auto& x : want) cin >> x;
    for (auto& x : size_) cin >> x;
    memo.assign(n, vector<int>(1 << m, -1));
    cout << best(0, 0) << '\n';
    return 0;
}
