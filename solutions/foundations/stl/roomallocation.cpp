// CSES 1164 Room Allocation: fewest rooms so that customers in one room never overlap.
// Sort customers by arrival; a min-heap holds (departure, room) of the occupied rooms.
// The room that frees up first is the only one worth checking. O(n log n).
#include <algorithm>
#include <functional>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<pair<int, int>> stay(n);  // (arrival, departure)
    for (auto &[a, b] : stay) cin >> a >> b;

    vector<int> order(n);
    for (int i = 0; i < n; ++i) order[i] = i;
    sort(order.begin(), order.end(), [&](int i, int j) { return stay[i].first < stay[j].first; });

    // greater<> turns the default max-heap into a min-heap: top() is the earliest departure.
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> busy;
    vector<int> room(n);
    int rooms = 0;
    for (int i : order) {
        auto [arrive, leave] = stay[i];
        if (!busy.empty() && busy.top().first < arrive) {
            room[i] = busy.top().second;  // that guest left before day `arrive`
            busy.pop();
        } else {
            room[i] = ++rooms;            // every room is still busy on day `arrive`
        }
        busy.push({leave, room[i]});
    }

    cout << rooms << '\n';
    for (int i = 0; i < n; ++i) cout << room[i] << (i + 1 < n ? ' ' : '\n');
    return 0;
}
