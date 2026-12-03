// Brute force for CSES 1749 List Removals: a vector and erase at position p - 1.
// O(n^2): too slow for the real limits, but obviously correct, so we trust it on small tests.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> x(n);
    for (auto &v : x) cin >> v;
    for (int step = 0; step < n; ++step) {
        int p;
        cin >> p;
        cout << x[p - 1] << (step + 1 < n ? ' ' : '\n');
        x.erase(x.begin() + (p - 1));
    }
    return 0;
}
