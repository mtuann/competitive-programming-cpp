// Checker for Codeforces 873D - Merge Sort: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// If the solution prints -1: accept when the brute force also says -1; without a brute force (max tests)
// accept when k is even or k > 2n - 1 (the count of calls is always odd and at most 2n - 1).
// Otherwise the output must be a permutation of 1..n on which the merge sort of the statement makes
// exactly k calls (simulated here, O(n log n)).
#include <algorithm>
#include <fstream>
#include <vector>

using namespace std;

long long calls;
void mergesort(vector<int> &a, int l, int r) {
    ++calls;
    if (is_sorted(a.begin() + l, a.begin() + r)) return;
    int mid = (l + r) / 2;
    mergesort(a, l, mid);
    mergesort(a, mid, r);
    inplace_merge(a.begin() + l, a.begin() + mid, a.begin() + r);
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), ref(argv[3]);
    int n, k;
    in >> n >> k;
    long long first;
    if (!(sol >> first)) return 1;
    if (first == -1) {
        long long want;
        if (ref >> want) return want == -1 ? 0 : 1;
        return (k % 2 == 0 || k > 2 * n - 1) ? 0 : 1;
    }
    vector<int> a(n);
    a[0] = (int)first;
    for (int i = 1; i < n; ++i)
        if (!(sol >> a[i])) return 1;
    int extra;
    if (sol >> extra) return 1;  // too many numbers
    vector<char> seen(n + 1, 0);
    for (int x : a) {
        if (x < 1 || x > n || seen[x]) return 1;
        seen[x] = 1;
    }
    calls = 0;
    mergesort(a, 0, n);
    return calls == k ? 0 : 1;
}
