// Brute force for Kattis Ultra-QuickSort: insertion sort. Insert the values one by one into a sorted
// prefix; the new value x jumps over exactly the earlier values greater than x, i.e. one adjacent swap
// each, so the total number of jumps is the answer. upper_bound finds the place, vector::insert shifts
// the greater values (O(n^2) moves in the worst case, but done by memmove: fast enough for the
// n = 65 538 overflow edge case). Shares nothing with merge sort.
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    while (cin >> n && n > 0) {
        vector<long long> sorted;
        long long swaps = 0;
        for (int i = 0; i < n; ++i) {
            long long x;
            cin >> x;
            auto at = upper_bound(sorted.begin(), sorted.end(), x);
            swaps += sorted.end() - at;             // earlier values greater than x
            sorted.insert(at, x);
        }
        cout << swaps << '\n';
    }
    return 0;
}
