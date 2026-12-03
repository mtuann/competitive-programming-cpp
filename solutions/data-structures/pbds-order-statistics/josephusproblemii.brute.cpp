// Brute force for CSES 2163 Josephus Problem II: a vector of the children still in the circle,
// erase by index. O(n^2) time; for small tests only. Portable (no PBDS).
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    long long k;
    cin >> n >> k;
    vector<int> c;
    for (int i = 1; i <= n; ++i) c.push_back(i);
    int pos = 0;
    bool first = true;
    while (!c.empty()) {
        // skip k children one by one (k is small in brute tests)
        for (long long s = 0; s < k % (long long)c.size(); ++s) pos = (pos + 1) % (int)c.size();
        cout << (first ? "" : " ") << c[pos];
        first = false;
        c.erase(c.begin() + pos);
        if (!c.empty()) pos %= (int)c.size();
    }
    cout << '\n';
    return 0;
}
