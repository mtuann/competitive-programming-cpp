// Brute force for VODIVIDE (n <= 10; equal a only together with equal b): try every perfect matching of the
// coins; in each pair Son gets the coin with the smaller a. Prints only Son's best total; the checker
// validates the pairs.
#include <iostream>
#include <vector>
using namespace std;

int n;
vector<long long> a, b;
long long best = -1;

void go(vector<bool> &used, long long son) {
    int i = 0;
    while (i < n && used[i]) i++;
    if (i == n) {
        best = max(best, son);
        return;
    }
    used[i] = true;
    for (int j = i + 1; j < n; j++)
        if (!used[j]) {
            used[j] = true;
            go(used, son + (a[i] < a[j] ? b[i] : b[j]));
            used[j] = false;
        }
    used[i] = false;
}

int main() {
    cin >> n;
    a.resize(n);
    b.resize(n);
    for (auto &x : a) cin >> x;
    for (auto &x : b) cin >> x;
    vector<bool> used(n, false);
    go(used, 0);
    cout << best << '\n';
    return 0;
}
