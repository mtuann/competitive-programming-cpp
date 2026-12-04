// AtCoder ABC141 D: Powerful Discount Tickets.
// N items with prices A_i and M tickets; Y tickets on an item of price X make it cost floor(X / 2^Y).
// Minimize the total price. Limits: 1 <= N, M <= 1e5, 1 <= A_i <= 1e9.
// Greedy (extremal choice with a heap): give each ticket, one at a time, to the item that is currently
// the most expensive. Halving price v saves v - floor(v / 2), which grows with v, and the savings of one
// item never grow from one ticket to the next, so the most expensive item always gives the largest
// saving still available.
// Complexity: O((N + M) log N) time, O(N) memory. The total reaches 1e14: long long.
// Assumes: prices in a max-heap; floor(floor(v / 2) / 2) = floor(v / 4), so halving the current price
// once per ticket equals floor(A / 2^Y).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/greedy/greedy-foundations/
#include <iostream>
#include <queue>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    priority_queue<long long> price;  // max-heap: the most expensive item on top
    for (int i = 0; i < n; ++i) {
        long long a;
        cin >> a;
        price.push(a);
    }
    for (int k = 0; k < m; ++k) {  // one ticket at a time
        long long top = price.top();
        price.pop();
        price.push(top / 2);
    }
    long long total = 0;
    while (!price.empty()) {
        total += price.top();
        price.pop();
    }
    cout << total << '\n';
    return 0;
}
