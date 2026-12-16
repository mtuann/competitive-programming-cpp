// Codeforces 873D - Merge Sort: a call on a sorted segment stops (1 call); a call on an unsorted segment
// of length >= 2 makes exactly 2 more calls. So the count is 1 + 2 * (number of unsorted calls): it is odd,
// and at most 2n - 1 (every segment of the recursion tree, C(n) = 1 + C(floor(n/2)) + C(ceil(n/2)), C(1) = 1).
// Build: start from 1..n and, in preorder, "unsort" segments by swapping their two middle elements
// until (k - 1) / 2 segments are unsorted.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/recurrences-master-theorem/
#include <algorithm>
#include <cstdio>
#include <numeric>
#include <vector>

using namespace std;

vector<int> a;
int need;  // how many more segments must be unsorted

// a[l..r-1] is sorted when we enter. Unsort it (if still needed), then recurse into both halves.
void build(int l, int r) {
    if (need == 0 || r - l < 2) return;
    int mid = (l + r) / 2;
    // Swapping a[mid-1] and a[mid] breaks the order of [l, r) but keeps [l, mid) and [mid, r)
    // each sorted, so the two child calls start from sorted segments again.
    swap(a[mid - 1], a[mid]);
    --need;
    build(l, mid);
    build(mid, r);
}

int main() {
    int n, k;
    scanf("%d %d", &n, &k);
    if (k % 2 == 0 || k > 2 * n - 1) {
        printf("-1\n");
        return 0;
    }
    a.resize(n);
    iota(a.begin(), a.end(), 1);
    need = (k - 1) / 2;
    build(0, n);
    for (int i = 0; i < n; ++i) printf("%d%c", a[i], i + 1 < n ? ' ' : '\n');
    return 0;
}
