// Brute force for CSES 1164 Room Allocation.
// The answer k is the largest number of customers present on one day (no assignment can use
// fewer rooms). It is enough to look at arrival days: the busiest moment starts at some arrival.
// Then first-fit: in arrival order, put each customer into the lowest room that is free. O(n^2).
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n), b(n);
    for (int i = 0; i < n; ++i) cin >> a[i] >> b[i];

    int k = 0;
    for (int d = 0; d < n; ++d) {
        int present = 0;
        for (int i = 0; i < n; ++i)
            if (a[i] <= a[d] && a[d] <= b[i]) ++present;
        k = max(k, present);
    }

    vector<int> order(n);
    for (int i = 0; i < n; ++i) order[i] = i;
    stable_sort(order.begin(), order.end(), [&](int i, int j) { return a[i] < a[j]; });
    vector<long long> last_leave;  // last_leave[r] = departure of the latest guest in room r + 1
    vector<int> room(n);
    for (int i : order) {
        int r = 0;
        while (r < (int)last_leave.size() && last_leave[r] >= a[i]) ++r;
        if (r == (int)last_leave.size()) last_leave.push_back(0);
        last_leave[r] = b[i];
        room[i] = r + 1;
    }

    cout << k << '\n';
    for (int i = 0; i < n; ++i) cout << room[i] << (i + 1 < n ? ' ' : '\n');
    return 0;
}
