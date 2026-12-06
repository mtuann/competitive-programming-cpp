// Brute force for CSES 1621 Distinct Numbers: a value is new if no earlier position holds it.
// O(n^2): too slow for n = 2 * 10^5, but obviously correct, so we trust it on small tests.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    int distinct = 0;
    for (int i = 0; i < n; ++i) {
        bool seen_before = false;
        for (int j = 0; j < i; ++j) {
            if (a[j] == a[i]) seen_before = true;
        }
        if (!seen_before) ++distinct;
    }
    cout << distinct << '\n';
    return 0;
}
