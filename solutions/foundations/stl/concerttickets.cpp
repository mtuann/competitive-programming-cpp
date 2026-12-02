// CSES 1091 Concert Tickets: each customer takes the most expensive ticket with price <= budget.
// A multiset keeps the remaining prices sorted, with duplicates; every step is O(log n).
#include <iostream>
#include <set>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    multiset<int> prices;
    for (int i = 0; i < n; ++i) {
        int h;
        cin >> h;
        prices.insert(h);
    }

    for (int j = 0; j < m; ++j) {
        int budget;
        cin >> budget;
        auto it = prices.upper_bound(budget);  // first price > budget
        if (it == prices.begin()) {
            cout << -1 << '\n';                // every price is > budget
        } else {
            --it;                              // largest price <= budget
            cout << *it << '\n';
            prices.erase(it);                  // erase ONE copy (the iterator), not the value
        }
    }
    return 0;
}
