// AtCoder ABC250 G: Stonks (the same problem as Codeforces 865D Buy Low Sell High).
// On day i the price is P_i; each day buy one unit, sell one unit, or do nothing. Stock left at the end
// is worth 0. Maximize the profit. Limits: 1 <= N <= 2e5, 1 <= P_i <= 1e9.
// Regret greedy: keep a min-heap of prices you could still "buy at". On day i, if the cheapest one is
// below P_i, sell today against it (profit P_i - cheapest) and push P_i once more: that copy is the
// option to undo today's sale later (selling the same unit on a better day j instead earns
// (P_i - cheapest) + (P_j - P_i) = P_j - cheapest). Always push P_i as a possible purchase.
// Complexity: O(N log N) time, O(N) memory. The profit reaches about 1e14: long long.
// Assumes: days 0-based in input order.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/greedy/greedy-foundations/
#include <functional>
#include <iostream>
#include <queue>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    priority_queue<long long, vector<long long>, greater<long long>> buy;  // min-heap of buy options
    long long profit = 0;
    for (int i = 0; i < n; ++i) {
        long long p;
        cin >> p;
        if (!buy.empty() && buy.top() < p) {
            profit += p - buy.top();  // sell today against the cheapest option
            buy.pop();
            buy.push(p);              // regret option: undo this sale on a later, better day
        }
        buy.push(p);                  // today as a possible purchase
    }
    cout << profit << '\n';
    return 0;
}
