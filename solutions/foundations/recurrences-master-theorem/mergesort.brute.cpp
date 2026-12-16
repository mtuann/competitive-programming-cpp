// Brute force for Codeforces 873D - Merge Sort: try every permutation of 1..n (n <= 8) in
// lexicographic order, simulate the merge sort of the statement while counting calls, print the
// first permutation with exactly k calls, or -1.
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

int calls;
void mergesort(vector<int> &a, int l, int r) {
    ++calls;
    if (is_sorted(a.begin() + l, a.begin() + r)) return;
    int mid = (l + r) / 2;
    mergesort(a, l, mid);
    mergesort(a, mid, r);
    inplace_merge(a.begin() + l, a.begin() + mid, a.begin() + r);
}

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> p(n);
    iota(p.begin(), p.end(), 1);
    do {
        vector<int> a = p;
        calls = 0;
        mergesort(a, 0, n);
        if (calls == k) {
            for (int i = 0; i < n; ++i) cout << p[i] << (i + 1 < n ? ' ' : '\n');
            return 0;
        }
    } while (next_permutation(p.begin(), p.end()));
    cout << -1 << '\n';
    return 0;
}
