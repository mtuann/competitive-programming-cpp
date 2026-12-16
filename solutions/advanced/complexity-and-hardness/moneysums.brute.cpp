// Brute force for CSES 1745 Money Sums: keep the set of all sums of the coins read so far and add each
// coin to every member (exact set arithmetic, no table, no bound on the sums).
#include <iostream>
#include <set>
using namespace std;

int main() {
    int n;
    cin >> n;
    set<int> sums = {0};
    for (int i = 0; i < n; ++i) {
        int v;
        cin >> v;
        set<int> next = sums;
        for (int s : sums) next.insert(s + v);
        sums = next;
    }
    sums.erase(0);
    cout << sums.size() << '\n';
    bool first = true;
    for (int s : sums) {
        cout << (first ? "" : " ") << s;
        first = false;
    }
    cout << '\n';
    return 0;
}
