// Problem: Destroying Array
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/722/C
// Variant: forward in time, no reversal.
// Keep the destroyed positions in a set (with sentinels 0 and n + 1) and the sums of the current segments
// between consecutive destroyed positions in a multiset. Destroying p inside the segment (l, r) removes
// sum(l+1..r-1) and adds sum(l+1..p-1) and sum(p+1..r-1); the answer is the largest sum in the multiset
// (an empty segment has sum 0). O(n log n). With negative values and whole-block sums it stays correct,
// unlike the running maximum (see the counterexample on the topic page).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/thinking/complement-and-reverse/
#include <cstdio>
#include <iterator>
#include <set>
#include <vector>

using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> pre(n + 1, 0);  // pre[i] = a_1 + ... + a_i
    for (int i = 1; i <= n; ++i) {
        long long x;
        scanf("%lld", &x);
        pre[i] = pre[i - 1] + x;
    }
    auto seg = [&](int l, int r) { return pre[r] - pre[l - 1]; };  // sum of a_l..a_r (0 when l > r)

    set<int> destroyed = {0, n + 1};
    multiset<long long> sums = {seg(1, n)};
    for (int i = 0; i < n; ++i) {
        int p;
        scanf("%d", &p);
        auto it = destroyed.insert(p).first;
        int l = *prev(it), r = *next(it);
        sums.erase(sums.find(seg(l + 1, r - 1)));
        sums.insert(seg(l + 1, p - 1));
        sums.insert(seg(p + 1, r - 1));
        printf("%lld\n", *sums.rbegin());
    }
    return 0;
}
