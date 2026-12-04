// Brute force for CSES 3151 Bubble Sort Rounds I: run the rounds literally (scan left to right, swap
// adjacent values that are out of order) and count the rounds until the array is sorted. O(n^2).
#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> x(n);
    for (auto &v : x) cin >> v;
    int rounds = 0;
    while (!is_sorted(x.begin(), x.end())) {
        for (int i = 0; i + 1 < n; ++i)
            if (x[i] > x[i + 1]) swap(x[i], x[i + 1]);
        ++rounds;
    }
    cout << rounds << '\n';
    return 0;
}
