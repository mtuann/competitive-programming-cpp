// Brute force for Persistent List: every list is a full vector, every operation copies.
// O(total length) per operation; only for small inputs.
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    const long long MOD = 1000000007;
    int n;
    cin >> n;
    vector<vector<long long>> lists(1);
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        lists.push_back({x});
    }
    auto sum = [&](const vector<long long>& a) {
        long long s = 0;
        for (long long x : a) s = (s + x) % MOD;
        return s;
    };
    int m;
    cin >> m;
    string op;
    while (m--) {
        int i, j;
        cin >> op >> i;
        if (op == "merge") {
            cin >> j;
            vector<long long> c = lists[i];
            c.insert(c.end(), lists[j].begin(), lists[j].end());
            lists.push_back(c);
            cout << sum(c) << '\n';
        } else {
            const vector<long long> a = lists[i];
            size_t cut = op == "head" ? 1 : a.size() - 1;
            vector<long long> L(a.begin(), a.begin() + cut), R(a.begin() + cut, a.end());
            lists.push_back(L);
            lists.push_back(R);
            cout << sum(L) << '\n' << sum(R) << '\n';
        }
    }
    return 0;
}
