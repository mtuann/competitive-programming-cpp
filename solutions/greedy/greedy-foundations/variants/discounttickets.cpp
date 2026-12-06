// AtCoder ABC141 D: Powerful Discount Tickets (variant: list every saving, keep the M largest).
// N items with prices A_i and M tickets; Y tickets on an item of price X make it cost floor(X / 2^Y).
// Minimize the total price. Limits: 1 <= N, M <= 1e5, 1 <= A_i <= 1e9.
// Idea: the k-th ticket on an item whose current price is v saves v - floor(v / 2). The savings of one item
// never grow from one ticket to the next, and an item has at most 30 positive savings (A_i <= 1e9 < 2^30).
// So any set of M savings that are the M largest overall can be realized by giving each item a prefix of its
// own savings (ties are interchangeable): write down all savings, sort them in decreasing order, and subtract
// the largest min(M, count) of them from the sum of the prices. No heap; one sort of at most 3e6 numbers.
// Complexity: O(N log A) savings, O(N log A * log(N log A)) time for the sort, O(N log A) memory.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/greedy/greedy-foundations/
#include <algorithm>
#include <functional>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    long long total = 0;
    vector<long long> saving;  // every positive saving of every item
    saving.reserve(static_cast<size_t>(n) * 30);
    for (int i = 0; i < n; ++i) {
        long long a;
        cin >> a;
        total += a;
        for (long long v = a; v > 0; v /= 2) saving.push_back(v - v / 2);
    }
    sort(saving.begin(), saving.end(), greater<long long>());
    int take = min<long long>(m, static_cast<long long>(saving.size()));
    for (int k = 0; k < take; ++k) total -= saving[k];
    cout << total << '\n';
    return 0;
}
