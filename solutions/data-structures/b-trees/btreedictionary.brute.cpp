// Brute force for B-Tree Dictionary: a vector of distinct keys, membership by a linear scan. O(q^2).
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int q;
    cin >> q;
    vector<long long> keys;
    while (q--) {
        char op;
        long long x;
        cin >> op >> x;
        bool has = find(keys.begin(), keys.end(), x) != keys.end();
        if (op == '+' && !has) keys.push_back(x);
        if (op == '?') cout << (has ? 1 : 0) << '\n';
    }
    return 0;
}
