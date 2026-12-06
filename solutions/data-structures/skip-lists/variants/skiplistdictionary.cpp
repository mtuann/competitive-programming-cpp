// Problem: Skiplist Dictionary
// Judge: Repo benchmark
// Source URL: https://opendatastructures.org/ods-cpp/4_Skiplists.html
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/skip-lists/skiplistdictionary/
// An empty set; q <= 2e5 operations with 0 <= x <= 1e9: "+ x" add, "- x" remove (both ignored if they change
// nothing), "? x" print 1 / 0, "C x" print the smallest element >= x, "F x" the largest element <= x (or -1).
// Contest route: std::set (a red-black tree) with lower_bound / upper_bound. O(log n) worst case per operation.

#include <iostream>
#include <set>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> q;
    set<long long> s;
    while (q--) {
        char op;
        long long x;
        cin >> op >> x;
        if (op == '+') s.insert(x);
        else if (op == '-') s.erase(x);
        else if (op == '?') cout << (s.count(x) ? 1 : 0) << '\n';
        else if (op == 'C') {  // smallest element >= x
            auto it = s.lower_bound(x);
            cout << (it == s.end() ? -1 : *it) << '\n';
        } else {  // F: largest element <= x
            auto it = s.upper_bound(x);
            cout << (it == s.begin() ? -1 : *prev(it)) << '\n';
        }
    }
    return 0;
}
