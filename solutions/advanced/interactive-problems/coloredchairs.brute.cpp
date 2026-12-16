// Brute force for CSES 3273 Colored Chairs: ask every chair (n queries, far over the budget of 20), then scan
// the circle for two equal neighbors. Run it with `./interactor <test-file> --no-limit`: it checks the interactor
// and the tests, not the query budget.

#include <iostream>
#include <string>

using namespace std;

int main() {
    int n;
    cin >> n;
    string c(n + 1, '?');
    for (int i = 1; i <= n; ++i) {
        cout << "? " << i << endl;
        string reply;
        cin >> reply;
        c[i] = reply[0];
    }
    for (int i = 1; i <= n; ++i)
        if (c[i] == c[i % n + 1]) {
            cout << "! " << i << endl;
            return 0;
        }
    return 0;
}
