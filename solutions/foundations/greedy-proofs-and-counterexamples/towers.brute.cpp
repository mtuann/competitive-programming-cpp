// Brute force for CSES 1073 Towers: try every legal placement of every cube (on any tower whose top is
// strictly larger, or on a new tower) and keep the fewest towers. Exponential; small inputs only.
// It trusts no greedy rule: it is the referee the greedy is tested against.
#include <iostream>
#include <vector>

using namespace std;

int n, best;
vector<int> k, tops;

void go(int i) {
    if ((int)tops.size() >= best) return;  // cannot beat the best found so far
    if (i == n) {
        best = (int)tops.size();
        return;
    }
    for (size_t t = 0; t < tops.size(); ++t)
        if (tops[t] > k[i]) {
            int old = tops[t];
            tops[t] = k[i];
            go(i + 1);
            tops[t] = old;
        }
    tops.push_back(k[i]);
    go(i + 1);
    tops.pop_back();
}

int main() {
    cin >> n;
    k.resize(n);
    for (int &x : k) cin >> x;
    best = n + 1;
    go(0);
    cout << best << '\n';
    return 0;
}
