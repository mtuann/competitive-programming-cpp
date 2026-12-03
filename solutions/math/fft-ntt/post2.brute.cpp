// Brute force for VNOJ POST2 (A cong B version 2): count the values of C, then for every pair
// (i, j) add the number of k with C_k = A_i + B_j. O(N^2 log N): small inputs only.
#include <iostream>
#include <map>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n), b(n);
    map<long long, long long> c;
    for (auto &x : a) cin >> x;
    for (auto &x : b) cin >> x;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        ++c[x];
    }
    long long total = 0;
    for (long long x : a)
        for (long long y : b) {
            auto it = c.find(x + y);
            if (it != c.end()) total += it->second;
        }
    cout << total << '\n';
    return 0;
}
