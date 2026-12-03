// Brute force for Slimes: try every adjacent pair at every step (all merge orders), exponential.
// Independent of the interval DP: it simulates the merges. Only for n <= 8.
#include <climits>
#include <iostream>
#include <vector>

using namespace std;

long long best(vector<long long> p) {
    if (p.size() <= 1) return 0;
    long long res = LLONG_MAX;
    for (size_t i = 0; i + 1 < p.size(); ++i) {
        vector<long long> q(p.begin(), p.begin() + i);
        q.push_back(p[i] + p[i + 1]);
        q.insert(q.end(), p.begin() + i + 2, p.end());
        res = min(res, p[i] + p[i + 1] + best(q));
    }
    return res;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    cout << best(a) << '\n';
    return 0;
}
