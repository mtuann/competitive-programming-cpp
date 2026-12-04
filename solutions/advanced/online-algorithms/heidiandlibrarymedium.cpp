// Problem: Heidi and Library (medium)
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/802/A2
// Topic: online algorithms, offline paging (Belady)
// Page: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/online-algorithms/
// Idea: the easy version with n, k <= 400000: Belady's rule (evict the book requested furthest in the future) with
// the next request of every position precomputed right to left and the library kept in a std::set ordered by
// next request. O(n log n) time, O(n) memory.

#include <cstdio>
#include <iterator>
#include <set>
#include <utility>
#include <vector>

using namespace std;

int main() {
    int n, k;
    if (scanf("%d %d", &n, &k) != 2) return 0;
    vector<int> a(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%d", &a[i]);

    vector<int> nxt(n + 1), later(n + 1, n + 1);  // later[b] = nearest request of book b after i; n + 1 = never
    for (int i = n; i >= 1; --i) {
        nxt[i] = later[a[i]];
        later[a[i]] = i;
    }

    set<pair<int, int>> lib;     // (next request, book)
    vector<int> key(n + 1, 0);   // key[b] = next request of book b while it is in the library, 0 = absent
    long long cost = 0;
    for (int i = 1; i <= n; ++i) {
        int b = a[i];
        if (key[b]) {
            lib.erase({key[b], b});
        } else {
            ++cost;
            if ((int)lib.size() == k) {
                auto far = prev(lib.end());
                key[far->second] = 0;
                lib.erase(far);
            }
        }
        lib.insert({nxt[i], b});
        key[b] = nxt[i];
    }
    printf("%lld\n", cost);
    return 0;
}
