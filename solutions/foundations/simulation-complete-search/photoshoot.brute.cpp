// Brute force for Photoshoot: walk through every permutation of 1..n in lexicographic order and print the first
// one whose neighbor sums equal b. O(n! * n); small n only (n <= 8: 40 320 permutations).
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> b(n - 1);
    for (int &x : b) cin >> x;
    vector<int> a(n);
    iota(a.begin(), a.end(), 1);
    do {
        bool match = true;
        for (int i = 0; i + 1 < n && match; ++i) match = (a[i] + a[i + 1] == b[i]);
        if (match) {
            for (int i = 0; i < n; ++i) cout << a[i] << (i + 1 < n ? ' ' : '\n');
            return 0;
        }
    } while (next_permutation(a.begin(), a.end()));
    return 0;
}
