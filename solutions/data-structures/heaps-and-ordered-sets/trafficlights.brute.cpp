// Brute force for CSES 1163 Traffic Lights: after each light, sort all positions and scan the gaps. O(n^2 log n).
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int x, n;
    cin >> x >> n;
    vector<int> pos = {0, x};
    for (int i = 0; i < n; ++i) {
        int p;
        cin >> p;
        pos.push_back(p);
        sort(pos.begin(), pos.end());
        int best = 0;
        for (size_t j = 1; j < pos.size(); ++j) best = max(best, pos[j] - pos[j - 1]);
        cout << best << (i + 1 < n ? ' ' : '\n');
    }
    return 0;
}
