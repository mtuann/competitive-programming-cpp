// Brute force for CSES 1640 Sum of Two Values: check every pair i < j.
// O(n^2), obviously correct. Several answers may be valid; sumoftwovalues.check.cpp accepts any.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    long long x;
    cin >> n >> x;
    vector<long long> a(n);
    for (auto& v : a) cin >> v;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j)
            if (a[i] + a[j] == x) {
                cout << i + 1 << ' ' << j + 1 << '\n';
                return 0;
            }
    cout << "IMPOSSIBLE\n";
    return 0;
}
