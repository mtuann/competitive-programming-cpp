// Template: Prefix-constraint greedy with heap repair ("take it, regret the worst one later")
// Signal: items come in a fixed order (or you sort them first), you keep a subset, and a rule must hold on
//   EVERY prefix: "health never negative", "at most cap[p] chosen among the first p", "balance >= 0".
// Assumes: items in a 0-based vector, processed in the given order; "prefix p" = the first p items
//   (items 0..p-1), so cap is indexed by the prefix length: cap[1..n], cap.size() == n + 1, cap[0] unused.
//   start >= 0. Values and sums fit long long.
// Exposes:
//   keep_nonneg_prefix(a, start) -> kept flags of a largest subset such that start + (sum of the kept items
//     among the first p) >= 0 for every p; among the largest ones, its sum is the largest. (CF 1526C Potions)
//   choose_under_caps(cost, cap) -> chosen flags of a largest subset with at most cap[p] chosen among the
//     first p items for every p; among the largest ones, its total cost is the smallest. (VODIVIDE)
// Why it is safe: after each prefix the kept multiset holds, for every k at once, the best k choices
//   (the page proves it), so dropping its worst element never loses an option.
// Complexity: O(n log n) time, O(n) memory.
// Main trap: skipping the current item instead of dropping the worst kept one.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/greedy/prefix-constraints/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/greedy/prefix-constraints/potions/

#include <functional>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

vector<char> keep_nonneg_prefix(const vector<long long>& a, long long start = 0) {
    int n = (int)a.size();
    vector<char> kept(n, 0);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<pair<long long, int>>> pq;
    long long sum = start;
    for (int i = 0; i < n; i++) {
        kept[i] = 1;  // take it
        sum += a[i];
        pq.push({a[i], i});
        if (sum < 0) {  // the prefix broke: give back the most harmful kept item
            auto [v, j] = pq.top();
            pq.pop();
            kept[j] = 0;
            sum -= v;
        }
    }
    return kept;
}

vector<char> choose_under_caps(const vector<long long>& cost, const vector<int>& cap) {
    int n = (int)cost.size();
    vector<char> chosen(n, 0);
    priority_queue<pair<long long, int>> pq;  // max-heap: the most expensive chosen item on top
    for (int i = 0; i < n; i++) {
        chosen[i] = 1;
        pq.push({cost[i], i});
        while ((int)pq.size() > max(cap[i + 1], 0)) {  // prefix length i + 1 is over its cap
            chosen[pq.top().second] = 0;
            pq.pop();
        }
    }
    return chosen;
}

int main() {
    vector<long long> a = {4, -4, 1, -3, 1, -3};
    vector<char> kept = keep_nonneg_prefix(a);
    int cnt = 0;
    for (char k : kept) cnt += k;
    cout << cnt << '\n';  // 5

    vector<long long> cost = {5, 1, 4, 2};
    vector<int> cap = {0, 0, 1, 1, 2};  // at most floor(p / 2) chosen among the first p
    vector<char> ch = choose_under_caps(cost, cap);
    long long total = 0;
    for (int i = 0; i < 4; i++)
        if (ch[i]) total += cost[i];
    cout << total << '\n';  // 3 (items 1 and 3)
    return 0;
}
