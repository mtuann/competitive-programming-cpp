// Problem: Heidi and Library (easy)
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/802/A1
// Topic: online algorithms, offline paging (Belady)
// Page: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/online-algorithms/
// Idea: buying a book = a page fault of a cache of k books that starts empty. The whole request sequence is known,
// so Belady's rule is optimal: on a fault with a full library, throw away the book whose next request is furthest
// in the future (a book never requested again is the best victim). n, k <= 80, so a plain O(n^2 k) scan is enough.

#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];

    vector<int> lib;  // books in the library
    long long cost = 0;
    for (int i = 1; i <= n; ++i) {
        bool have = false;
        for (int b : lib) have = have || b == a[i];
        if (have) continue;
        ++cost;
        if ((int)lib.size() == k) {
            int victim = 0, far = -1;
            for (int t = 0; t < (int)lib.size(); ++t) {
                int nxt = i + 1;
                while (nxt <= n && a[nxt] != lib[t]) ++nxt;  // n + 1 = never again
                if (nxt > far) far = nxt, victim = t;
            }
            lib.erase(lib.begin() + victim);
        }
        lib.push_back(a[i]);
    }
    cout << cost << '\n';
    return 0;
}
