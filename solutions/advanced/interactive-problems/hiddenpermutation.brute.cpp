// Brute force for CSES 3139 Hidden Permutation: a_i = 1 + (number of j with a_j < a_i), asking every
// ordered pair, n * (n - 1) questions. Run only on small n against the interactor with --no-limit.
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n + 1, 1);
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= n; ++j)
            if (i != j) {
                cout << "? " << j << ' ' << i << endl;
                string reply;
                cin >> reply;
                if (reply == "YES") ++a[i];
            }
    cout << '!';
    for (int i = 1; i <= n; ++i) cout << ' ' << a[i];
    cout << endl;
    return 0;
}
