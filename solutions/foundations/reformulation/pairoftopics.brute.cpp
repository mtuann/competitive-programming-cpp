// Brute force for Codeforces 1324D - Pair of Topics: test every pair i < j directly. O(n^2).
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n), b(n);
    for (auto &x : a) cin >> x;
    for (auto &x : b) cin >> x;
    long long pairs = 0;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j)
            if (a[i] + a[j] > b[i] + b[j]) ++pairs;
    cout << pairs << '\n';
    return 0;
}
